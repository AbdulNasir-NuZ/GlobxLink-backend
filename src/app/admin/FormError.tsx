export default function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="form-error" role="alert" style={{ marginBottom: 12 }}>{message.slice(0, 300)}</p>;
}
