import { useParams, Link, Navigate } from 'react-router-dom';
import Seo from '../../components/Seo/Seo';
import ProductCard from '../../components/ProductCard/ProductCard';
import { giftBySlug, productsForPage, listStats } from '../../data/seoContent';
import { useAllProducts } from '../../hooks/useAllProducts';
import { DELIVERY_SUMMARY } from '../../data/site';
import { giftHead } from '../../lib/seo';
import { Breadcrumbs, AnswerBox, PriceTable, DetailBlocks, FaqList, ExploreLinks } from '../../seo/content';

// Occasion / recipient / budget landing page (/gifts/:slug) - birthday, anniversary,
// valentines-day, wedding, for-couples, for-him, for-her, for-friends, housewarming,
// under-200, under-500, under-1000. Prerendered to static HTML too.
export default function GiftsPage() {
  const { slug } = useParams();
  const catalogue = useAllProducts();
  const g = giftBySlug(slug);
  if (!g) return <Navigate to="/shop" replace />;
  const list = productsForPage(g, catalogue);
  const s = listStats(list);

  return (
    <div className="page-container">
      <Seo head={giftHead(g, list)} />
      <div className="seo-frame seo-page">
        <Breadcrumbs LinkComp={Link} items={[{ name: 'Home', path: '/' }, { name: 'Shop', path: '/shop' }, { name: g.name, path: `/gifts/${g.slug}` }]} />
        <h1>{g.h1}</h1>
        <AnswerBox>{g.answer(s)}</AnswerBox>
        <p>{g.intro}</p>
        <div className="seo-product-grid">{list.map((p) => <ProductCard key={p.slug} product={p} />)}</div>
        <PriceTable list={list} LinkComp={Link} caption={`${g.name}: price, making time and customization`} />
        {g.details?.length > 0 && <DetailBlocks details={g.details} />}
        <p>{DELIVERY_SUMMARY}</p>
        <FaqList faqs={g.faqs} />
        <ExploreLinks LinkComp={Link} />
      </div>
    </div>
  );
}
