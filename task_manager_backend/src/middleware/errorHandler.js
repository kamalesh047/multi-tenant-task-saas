export const errorHandler = (err, req, res, next) => {
  console.error(err);
  
  if (err.name === 'ZodError') {
    return res.status(400).json({
      success: false,
      message: "Validation Error",
      errors: err.errors
    });
  }

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal Server Error"
  });
};
