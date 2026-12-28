export async function call(op: string, args: object = {}) {
  const response = await fetch("/api/pilot", {
    method: "POST",
    headers: { "content-type": "application/json", "x-pilot": "1" },
    body: JSON.stringify({ ...args, op }),
  });
  const data = await response.json();
  if (!response.ok) throw Error(data.error);
  return data;
}
export async function upload(op: string, file: File) {
  if (file.size > 4000000) throw Error("Maximum file size is 4 MB");
  const raw = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(Error("File read failed"));
    reader.readAsDataURL(file);
  });
  return call(op, { raw });
}
