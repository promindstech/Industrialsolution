import { Link } from 'react-router-dom';
import useMeta from '../hooks/useMeta.js';
import HeroSection from '../components/HeroSection.jsx';
import Marquee from '../components/Marquee.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import EnquiryForm from '../components/EnquiryForm.jsx';
import Icon from '../components/Icon.jsx';
import { SITE, whatsappLink } from '../config/site.js';
import { CATEGORIES } from '../data/products.js';

export default function HomePage() {
  useMeta({
    title: 'Industrial Solutions | Engineering Equipment & Laboratory Systems',
    description: 'Explore ITI trade tools, solar and welding equipment, workshop machines, engineering laboratory systems, and installation support.',
  });

  return (
    <>
      <HeroSection />
      <Marquee />

      <section className="section trade-directory" aria-labelledby="trade-directory-title">
        <div className="container">
          <div className="trade-directory__heading">
            <div>
              <p className="trade-directory__eyebrow">Explore our range</p>
              <h2 id="trade-directory-title">Equipment for every trade</h2>
              <p>Browse tools and training equipment by ITI trade, or view the full engineering catalogue.</p>
            </div>
            <Link to="/products" className="btn btn--ghost">View all products</Link>
          </div>
          <div className="trade-directory__grid">
            {CATEGORIES.filter((category) => category.reference).map((category, index) => (
              <Link key={category.id} to={`/products#cat-${category.id}`} className="trade-directory__item">
                <span className="trade-directory__number">{String(index + 1).padStart(2, '0')}</span>
                <span className="trade-directory__copy">
                  <strong>{category.name}</strong>
                  <small>{category.description}</small>
                </span>
                <span className="trade-directory__arrow" aria-hidden="true">&rarr;</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section id="enquiry" className="section section--grey">
        <div className="container enquiry-layout">
          <div className="enquiry-layout__intro">
            <SectionHeading title="Send Us Your Requirements" intro="Tell us what equipment or laboratory you need and we will get back to you. For a faster reply use WhatsApp or call." />
            <ul className="quick-contact">
              <li><Icon name="phone" size={20} /><a href={`tel:${SITE.phoneTel}`}>{SITE.phoneDisplay}</a></li>
              <li><Icon name="mail" size={20} /><a href={`mailto:${SITE.email}`}>{SITE.email}</a></li>
              <li><Icon name="chat" size={20} /><a href={whatsappLink()} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a></li>
              <li><Icon name="pin" size={20} /><a href={SITE.mapUrl} target="_blank" rel="noopener noreferrer">{SITE.address}</a></li>
            </ul>
          </div>
          <div className="enquiry-layout__form"><EnquiryForm /></div>
        </div>
      </section>
    </>
  );
}
