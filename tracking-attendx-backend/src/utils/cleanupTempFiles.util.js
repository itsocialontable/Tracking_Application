const fs = require("fs");

function cleanupTempFile(filePath) {
  if (!filePath) return;
  fs.unlink(filePath, () => {}); // error ignore — best-effort cleanup
}

module.exports = { cleanupTempFile };
