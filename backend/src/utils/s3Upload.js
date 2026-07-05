const { PutObjectCommand } = require('@aws-sdk/client-s3');
const { s3Client } = require('../config/aws');
const fs = require('fs');
const path = require('path');

/**
 * Uploads a file to AWS S3, falling back to local file storage if S3 config is missing.
 * @param {Express.Multer.File} file - Multer file object
 * @returns {Promise<string>} File S3 URL or Local URL
 */
const uploadToS3 = async (file) => {
  const bucketName = process.env.AWS_S3_BUCKET_NAME;
  const cleanFileName = `${Date.now()}_${file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_')}`;

  // Check if AWS S3 client and bucket are configured
  if (!s3Client || !bucketName) {
    console.log(`[S3-Fallback] AWS credentials or bucket not configured. Saving ${file.originalname} locally.`);
    return saveLocally(file, cleanFileName);
  }

  try {
    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: cleanFileName,
      Body: file.buffer,
      ContentType: file.mimetype
    });

    await s3Client.send(command);
    const region = process.env.AWS_REGION || 'us-east-1';
    
    // Construct standard URL: https://bucket.s3.region.amazonaws.com/filename
    const s3Url = `https://${bucketName}.s3.${region}.amazonaws.com/${cleanFileName}`;
    console.log(`[S3] File uploaded successfully to S3: ${s3Url}`);
    return s3Url;
  } catch (error) {
    console.error(`[S3] Error uploading file ${file.originalname} to S3, falling back to local:`, error.message);
    return saveLocally(file, cleanFileName);
  }
};

/**
 * Helper to save file to local public/uploads directory.
 */
const saveLocally = (file, fileName) => {
  const uploadDir = path.join(__dirname, '../../public/uploads');
  
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const filePath = path.join(uploadDir, fileName);
  fs.writeFileSync(filePath, file.buffer);
  
  // Return relative path. The express server will serve the 'public' directory statically.
  const localUrl = `/uploads/${fileName}`;
  console.log(`[S3-Fallback] File saved locally: ${localUrl}`);
  return localUrl;
};

module.exports = {
  uploadToS3
};
