const isHttps = process.env.APP_DOMAIN?.startsWith("https://");
const sameSite = isHttps ? "None" : "Lax";

const config = {
    authRequired: false,      // Allow public routes
    secret: process.env.SESSION_SECRET,
    clientSecret: process.env.MIRACL_SECRET,
    baseURL: process.env.APP_DOMAIN,
    clientID: process.env.MIRACL_CLIENT_ID,
    issuerBaseURL: process.env.MIRACL_ISSUER_BASE_URL,
    clientAuthMethod: "client_secret_post",
    session: {
        cookie: {
            sameSite,
            secure: Boolean(isHttps),
        },
    },
    transactionCookie: {
        sameSite,
    },
    authorizationParams: {
        response_type: "code",
        response_mode: "query",
        scope: "openid profile email",
    }
};

module.exports = config;
