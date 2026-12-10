import { Link } from '@tanstack/react-router';
import { ArrowUpRight } from 'lucide-react';
import { sections, type Article } from '@/lib/editorial';
export function Story({ article, compact = false }: { article: Article; compact?: boolean }) {
 return <Link to="/articolo/$slug" params={{ slug: article.slug }} className={compact ? 'editorial-link side-story' : 'editorial-link block'}>
 <div>{!compact && <div className="overflow-hidden mb-4"><img className="news-image" src={article.image} alt={article.alt} loading="lazy" /></div>}
 <p className="kicker mb-2">{sections.find(s => s.slug === article.section)?.label}</p><h3 className={`article-title ${compact ? 'text-[25px]' : 'text-[29px]'}`}>{article.title}</h3>
 {!compact && <p className="text-sm text-muted-foreground leading-relaxed mt-3">{article.excerpt}</p>}
 <div className="article-meta mt-4 flex items-center gap-2">{article.minutes} min di lettura <span>·</span> <span>{article.author}</span><ArrowUpRight className="size-3 ml-auto" /></div></div>
 {compact && <img className="hidden max-[720px]:block" src={article.image} alt={article.alt} loading="lazy" />}
 </Link>;
}
