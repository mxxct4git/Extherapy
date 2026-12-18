import { AwsClient } from "npm:aws4fetch@1.0.20";

export function getR2() {
  const account = Deno.env.get("R2_ACCOUNT_ID");
  const bucket = Deno.env.get("R2_BUCKET_NAME");
  const accessKeyId = Deno.env.get("R2_ACCESS_KEY_ID");
  const secretAccessKey = Deno.env.get("R2_SECRET_ACCESS_KEY");
  if (!account || !bucket || !accessKeyId || !secretAccessKey) throw new Error("R2_NOT_CONFIGURED");

  return {
    client: new AwsClient({ accessKeyId, secretAccessKey, region: "auto", service: "s3", retries: 2 }),
    base: `https://${account}.r2.cloudflarestorage.com/${bucket}`,
  };
}
