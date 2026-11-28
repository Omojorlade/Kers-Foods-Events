import { redirect } from "next/navigation";
/** One customer submission flow. Legacy links remain valid. */
export default function OldRequestOrderPage() { redirect("/request-quote"); }
