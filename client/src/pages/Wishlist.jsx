import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { useShop } from '../context/ShopContext';

export default function Wishlist() {
  const { wishlist } = useShop();
  if (!wishlist.length) return <div className="center empty"><h2>♡ Your wishlist is empty</h2><Link className="btn" to="/products">Discover products</Link></div>;
  return (
    <>
      <h1>My wishlist ({wishlist.length})</h1>
      <div className="grid">{wishlist.map((p) => <ProductCard key={p._id} product={p} />)}</div>
    </>
  );
}
