/** The rules for the contact form, used by the form and checked again on the server. */
export type Message = { name: string; email: string; message: string };
export const LONGEST: Record<keyof Message, number> = { name: 80, email: 200, message: 4000 };

export function checkMessage(from: Record<string, unknown>) {
  const read = (key: keyof Message) => (typeof from[key] === "string" ? from[key].trim() : "");
  const message: Message = {
    name: read("name").replace(/\s+/g, " "), // goes in the subject, so it stays on one line
    email: read("email"),
    message: read("message"),
  };
  const errors: Partial<Message> = {};
  if (!message.name) errors.name = "Please add your name.";
  if (!message.email) errors.email = "Please add your email, so I can write back.";
  else if (!/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(message.email)) errors.email = "That email doesn’t look quite right.";
  if (!message.message) errors.message = "Please write a short message.";
  for (const key of ["name", "email", "message"] as const)
    if (message[key].length > LONGEST[key]) errors[key] = `Please keep this under ${LONGEST[key]} characters.`;
  return { message, errors };
}
