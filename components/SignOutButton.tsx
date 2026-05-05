import { signOutAction } from "@/app/(app)/sign-out/actions";

export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <button
        type="submit"
        className="text-sm text-neutral-500 hover:text-neutral-900"
      >
        Odhlásit se
      </button>
    </form>
  );
}
