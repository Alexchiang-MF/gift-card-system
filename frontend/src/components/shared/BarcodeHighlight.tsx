import { splitBarcodeForHighlight } from '../../lib/barcode'

export default function BarcodeHighlight({ barcode }: { barcode: string }) {
  const { prefix, highlight, suffix } = splitBarcodeForHighlight(barcode)
  return (
    <span className="font-mono text-xs">
      {prefix}
      <span className="text-red-600 font-semibold">{highlight}</span>
      {suffix}
    </span>
  )
}
