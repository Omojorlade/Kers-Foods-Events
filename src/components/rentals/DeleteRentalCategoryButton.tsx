
"use client";

import type { FormEvent } from "react";

type Props = {
  name: string;
  action: () => Promise<void>;
};

export default function DeleteRentalCategoryButton({
  name,
  action,
}: Props) {
  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    const confirmed = window.confirm(
      `Delete the category "${name}"?\n\n` +
        "This action cannot be undone."
    );

    if (!confirmed) {
      event.preventDefault();
    }
  }

  return (
    <form
      action={action}
      onSubmit={handleSubmit}
    >
      <button
        type="submit"
        className="rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
      >
        Delete Category
      </button>
    </form>
  );
}
