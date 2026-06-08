import jwt from "jsonwebtoken";
import jwksClient from "jwks-rsa";

const client = jwksClient({
  jwksUri: 'http://localhost:4000/realms/EyeWay/protocol/openid-connect/certs', // your Keycloak realm
});

function getKey(header, callback) {
  client.getSigningKey(header.kid, function (err, key) {
    if (err) return callback(err);
    const signingKey = key.getPublicKey();
    callback(null, signingKey);
  });
}

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
  if (!token) return res.status(401).json({ message: "Unauthorized" });

  jwt.verify(token, getKey, {}, (err, decoded) => {
    if (err) return res.status(401).json({ message: err.message });

    // Keycloak payload
    req.user = {
      sub: decoded.sub, // Keycloak user ID
      email: decoded.email,
      roles: decoded.realm_access?.roles || [],
    };

    next();
  });
};

export default authMiddleware;