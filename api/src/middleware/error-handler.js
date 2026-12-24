function errorHandler(err, req, res, next) {

    // If the response has already started, let Express handle it.
    if (res.headersSent) {
        return next(err);
    }

    const statusCode = Number.isInteger(err.statusCode) && err.statusCode >= 400 && err.statusCode <= 599 ? err.statusCode : 500;

    const message = statusCode === 500 ? "Internal server error" : err.message || "Request failed";

    // Log unexpected server errors for debugging.
    if (err.statusCode === 500) {
        console.error("Unexpected server error: ", err);
    }

    return res.status(statusCode).json({
        success: false,
        error: message
    });

}

module.exports = errorHandler;