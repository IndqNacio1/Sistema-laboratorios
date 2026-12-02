import multer from 'multer';

export default multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 3 },
  fileFilter: (req, file, callback) => {
    if (file.mimetype === 'application/pdf') return callback(null, true);
    callback(Object.assign(new Error('Solo se permiten archivos PDF.'), { status: 400 }));
  },
});
