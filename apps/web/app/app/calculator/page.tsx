import { RoiCalculatorApp } from "@/components/calculator/RoiCalculatorApp";

export const dynamic = "force-dynamic";

export default async function CalculatorPage({
  searchParams,
}: {
  searchParams: Promise<{ price?: string; rent?: string; ccaa?: string }>;
}) {
  const sp = await searchParams;
  const price = Number(sp.price);
  const rent = Number(sp.rent);
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <RoiCalculatorApp
        initialPurchasePrice={Number.isFinite(price) && price > 0 ? price : undefined}
        initialMonthlyRent={Number.isFinite(rent) && rent > 0 ? rent : undefined}
        initialCcaa={sp.ccaa ?? undefined}
      />
    </div>
  );
}
