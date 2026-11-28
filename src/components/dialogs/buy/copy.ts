import { toast } from "@/stores/ui";

/** Copy text to the clipboard with a Vietnamese toast. */
export async function copyText(value: string, what: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(value);
    toast("Đã chép " + what);
  } catch {
    toast("Không chép được — hãy bôi đen và chép tay");
  }
}
