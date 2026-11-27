export function validateImage(file) {
  if (file && (!file.size || (file.type && !file.type.startsWith("image/")))) {
    return "Choose a valid image file.";
  }
  return "";
}

export function uploadErrorMessage(error, fallback) {
  const status = error.response?.status;
  if (status === 401 || status === 403) {
    return "Your session cannot save this item. Sign in to the admin dashboard again.";
  }
  if (status === 413 || error.response?.data?.code === "LIMIT_FILE_SIZE") {
    return "The upload exceeds the server's size limit. Choose a smaller image and try again.";
  }

  const message = error.response?.data?.message || error.response?.data?.error;
  return typeof message === "string" ? message : fallback;
}
