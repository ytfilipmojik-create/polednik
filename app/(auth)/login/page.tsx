"use client";

import { useState } from "react";
import { loginAction } from "./actions";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      action={async (formData) => {
        const res = await loginAction(formData);
        if (res?.error) setError(res.error);
      }}
      className="space-y-4"
    >
      <h1 className="text-xl font-semibold text-neutral-900">Almatrans · přihlášení</h1>
      <input
        type="email"
        name="email"
        required
        placeholder="E-mail"
        className="w-full border border-neutral-300 rounded-lg px-3 py-2"
      />
      <input
        type="password"
        name="password"
        required
        placeholder="Heslo"
        className="w-full border border-neutral-300 rounded-lg px-3 py-2"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        className="w-full bg-red-600 text-white rounded-lg py-2 hover:bg-red-700"
      >
        Přihlásit
      </button>
    </form>
  );
}
