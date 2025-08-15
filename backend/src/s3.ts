import AWS from 'aws-sdk';

const s3 = new AWS.S3({
  accessKeyId: process.env.MINIO_ACCESS_KEY,
  secretAccessKey: process.env.MINIO_SECRET_KEY,
  endpoint: `http://${process.env.MINIO_ENDPOINT}:${process.env.MINIO_PORT}`,
  s3ForcePathStyle: true,
  signatureVersion: 'v4',
});

export const bucketName = process.env.MINIO_BUCKET || 'audio-files';

// Создаем бакет, если он не существует
s3.createBucket({ Bucket: bucketName }, (err, data) => {
  if (err) {
    if (err.code !== 'BucketAlreadyOwnedByYou') {
      console.error('Error creating bucket:', err);
    }
  } else {
    console.log('Bucket created successfully:', data.Location);
  }
});

export default s3;
