import { ScanList, TabHeader } from '@/components/ScanList'

export default function ResultsScreen() {
  return <ScanList header={<TabHeader title="Results" />} filter="results" empty="No results yet." />
}
