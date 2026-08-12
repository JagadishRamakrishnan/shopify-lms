import { authenticate } from "../../app/shopify.server.js";

export const requireShopifyAuth = async (req, res, next) => {
  try {
    if (!req.headers || !req.headers.cookie) {
      return res.status(401).json({ success: false, message: "Authentication required." });
    }

    const session = await authenticate.admin(req);
    req.shopifySession = session;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: "Invalid or expired Shopify session." });
  }
};
