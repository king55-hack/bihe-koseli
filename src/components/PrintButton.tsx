"use client";
export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()}
      className="rounded-2xl bg-crimson px-8 py-4 text-xl font-bold text-white shadow-lg">
      🖨️ Print A4 poster / पोस्टर छाप्नुहोस्
    </button>
  );
}
