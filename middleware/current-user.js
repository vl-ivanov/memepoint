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
    const user = await User.findOneAndUpdate(
      { $or: [{ miraclId: profile.sub }, { email }] },
      {
        $set: {
          miraclId: profile.sub,
          email,
          username: email.split("@")[0],
          image: gravatar,
          role: adminEmails.includes(email) ? "admin" : "user",
        },
      },
      { upsert: true, new: true, runValidators: true },
    );

    req.user = user;
    res.locals.currentUser = user;
    next();
  } catch (err) {
    next(err);
  }
};
