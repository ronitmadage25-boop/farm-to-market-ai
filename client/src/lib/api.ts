export const apiRequest = async (
  method: string,
  url: string,
  data?: unknown | undefined
): Promise<Response> => {
  const res = await fetch(`/api${url}`, {
    method,
    headers: data ? { "Content-Type": "application/json" } : undefined,
    body: data ? JSON.stringify(data) : undefined,
  });

  if (!res.ok) {
    let message = "An error occurred";
    try {
      const errorData = await res.json();
      message = errorData.message || message;
    } catch {
      // Ignored
    }
    throw new Error(message);
  }

  return res;
};
