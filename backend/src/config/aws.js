const { S3Client } = require('@aws-sdk/client-s3');
const { SNSClient } = require('@aws-sdk/client-sns');
require('dotenv').config();

const region = process.env.AWS_REGION || 'us-east-1';

// Setup credentials if provided, otherwise default to SDK credentials chain
// (which resolves IAM roles on EC2 automatically)
const hasCredentials = process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY;

const awsConfig = {
  region,
  ...(hasCredentials && {
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
  }),
};

let s3Client = null;
let snsClient = null;

try {
  s3Client = new S3Client(awsConfig);
  snsClient = new SNSClient(awsConfig);
  
  if (hasCredentials) {
    console.log('AWS Clients initialized with credentials from environment variables.');
  } else {
    console.log('AWS Clients initialized. No explicit credentials found, relying on AWS credentials chain (e.g. EC2 Instance Profile IAM Role).');
  }
} catch (error) {
  console.warn('AWS SDK clients initialization warning:', error.message);
}

module.exports = {
  s3Client,
  snsClient,
  region
};
