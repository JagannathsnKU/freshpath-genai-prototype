import FreshPathDashboard from '@/components/ui/spatial-product-showcase';
import { MOCK_STORE_OPTIONS } from '@/data/mockDashboard';

export default function App() {
  return (
    <FreshPathDashboard storeOptions={MOCK_STORE_OPTIONS} />
  );
}
