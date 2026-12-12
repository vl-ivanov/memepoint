const crypto = require("crypto");
const User = require("../models/user");

function getGravatarUrl(email) {
  const normalizedEmail = (email || "john@example.com").toLowerCase().trim();
  const hash = crypto
    .createHash("md5")
    .update(normalizedEmail)
    .digest("hex");

  return `https://www.gravatar.com/avatar/${hash}?s=100&d=mp&r=g`;
}

module.exports = async (req, res, next) => {
  const profile = req.oidc.user;
  const email = profile?.email || profile?.sub || "";
  const gravatar = getGravatarUrl(email);

  req.user = null;
  res.locals.currentUser = null;
  res.locals.gravatar = gravatar;
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");

  if (!profile) {
    return next();
  }

  try {
    const adminEmails = (process.env.ADMIN_EMAIL || "").split(/\s*,\s*/);
    const update = {
      $set: {
        miraclId: profile.sub,
        email,
        username: email.split("@")[0],
        image: gravatar,
        role: adminEmails.includes(email) ? "admin" : "user",
      },
    };

    // Prefer the linked identity; use email only to migrate unlinked legacy users.
    let user = await User.findOneAndUpdate({ miraclId: profile.sub }, update, {
      new: true,
      runValidators: true,
    });

    if (!user) {
      try {
        user = await User.findOneAndUpdate(
          { email, miraclId: null },
          update,
          { upsert: true, new: true, runValidators: true },
        );
      } catch (err) {
        if (err.code !== 11000) {
          throw err;
        }

        // Another request may have linked the same identity concurrently.
        user = await User.findOne({ miraclId: profile.sub });
        if (!user) {
          throw err;
        }
      }
    }

    req.user = user;
    res.locals.currentUser = user;
    next();
  } catch (err) {
    next(err);
  }
};
