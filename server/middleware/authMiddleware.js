
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// ==========================================
// PROTECT MIDDLEWARE
// Verify JWT token and authenticate the user
// ==========================================

const protect = async (req, res, next) => {
    try {
        // Check whether JWT secret is configured
        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is missing in environment variables");

            return res.status(500).json({
                message: "Server authentication configuration error"
            });
        }

        // Get Authorization header
        const authHeader = req.headers.authorization;

        // Check if Authorization header exists
        if (!authHeader) {
            return res.status(401).json({
                message: "Not authorized, token missing"
            });
        }

        // Expected format: Bearer <token>
        const parts = authHeader.split(" ");

        if (
            parts.length !== 2 ||
            parts[0] !== "Bearer" ||
            !parts[1]
        ) {
            return res.status(401).json({
                message: "Invalid authorization format. Use Bearer token"
            });
        }

        const token = parts[1];

        // Verify JWT token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Check decoded token data
        if (!decoded.id) {
            return res.status(401).json({
                message: "Invalid token payload"
            });
        }

        // Find logged-in user in database
        // Exclude password from user object
        const user = await User.findById(decoded.id)
            .select("-password");

        // Check whether user still exists
        if (!user) {
            return res.status(401).json({
                message: "User account not found"
            });
        }

        // Attach authenticated user to request
        req.user = user;

        // Continue to next middleware/controller
        next();

    } catch (error) {

        // Handle expired token
        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                message: "Session expired. Please login again"
            });
        }

        // Handle invalid JWT
        if (error.name === "JsonWebTokenError") {
            return res.status(401).json({
                message: "Invalid authentication token"
            });
        }

        // Handle unexpected errors
        console.error("Authentication Error:", error);

        return res.status(500).json({
            message: "Authentication failed due to server error"
        });
    }
};


// ==========================================
// AUTHORIZE MIDDLEWARE
// Check whether user has the required role
// ==========================================

const authorize = (...roles) => {

    return (req, res, next) => {

        // User must be authenticated first
        if (!req.user) {
            return res.status(401).json({
                message: "Please login to access this resource"
            });
        }

        // Check whether user's role is allowed
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                message: "You are not allowed to access this resource"
            });
        }

        // User has required permission
        next();
    };
};


// Export middleware functions
module.exports = {
    protect,
    authorize
};
