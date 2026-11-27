export function validateImage(file) {
  if (file && (!file.size || (file.type && !file.type.startsWith("image/")))) {
    return "Choose a valid image file.";
  }
  return "";
}

export function uploadErrorMessage(error, fallback) {
  const status = error.response?.status;
  if (status === 401) {
    return "Your admin session is no longer valid. Sign in again, then retry.";
  }
  if (status === 403) {
    return "Your account does not have permission to make this change.";
  }
  if (status === 413 || error.response?.data?.code === "LIMIT_FILE_SIZE") {
    return "The upload exceeds the server's size limit. Choose a smaller image and try again.";
  }

  const message = error.response?.data?.message || error.response?.data?.error;
  return typeof message === "string" ? message : fallback;
}
