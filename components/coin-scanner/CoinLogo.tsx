import type { ScoredCoin } from "@/lib/coin-scanner";

export function CoinLogo({ coin }: { coin: ScoredCoin }) {
  if (coin.image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={coin.image} alt="" className="h-9 w-9 rounded-full bg-zinc-100" />
    );
  }

  return (
    <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800">
      {coin.symbol.slice(0, 2).toUpperCase()}
    </span>
  );
}
