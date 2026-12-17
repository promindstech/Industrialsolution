import { Link } from 'react-router-dom';
import useMeta from '../hooks/useMeta.js';
import PageHero from '../components/PageHero.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import ProductGrid from '../components/ProductGrid.jsx';
import EquipmentGallery from '../components/EquipmentGallery.jsx';
import VideoShowcase from '../components/VideoShowcase.jsx';
import ProcessTimeline from '../components/ProcessTimeline.jsx';
import CTABand from '../components/CTABand.jsx';
import { PAGE_PROCESS } from '../data/services.js';

export default function ProductsPage() {
  useMeta({
    title: 'ITI Trade Tools & Equipment Catalogue | Industrial Solutions',
    description: 'Browse tools and training equipment across ITI trade categories, engineering labs and industrial workshops.',
  });

  return (
    <>
      <PageHero crumb="Products" title="ITI Trade Tools & Equipment"
        text="Browse equipment by trade, search product details and explore our engineering laboratory range. Contact us for availability and specifications."
        image="/images/generator-trainer-row-laboratory.webp"
        alt="Row of generator and motor-generator trainers installed in a laboratory">
        <Link to="/#enquiry" className="btn btn--primary">Request a Quote</Link>
        <Link to="/about" className="btn btn--outline-light">About Us</Link>
      </PageHero>

      {/* full catalogue with filter + search */}
      <section id="catalogue" className="section">
        <div className="container">
          <SectionHeading title="Browse the Catalogue" intro="Choose a trade or search by product name and details. Select a product photo to enlarge it." />
          <ProductGrid />
        </div>
      </section>

      <section id="works" className="section section--grey">
        <div className="container">
          <SectionHeading title="Our Works" intro="Photographs of completed installations and equipment. Click any image to enlarge." />
          <EquipmentGallery />
        </div>
      </section>

      <VideoShowcase />

      <ProcessTimeline title="A structured, flexible process"
        intro="A proposed workflow from first conversation to handover. Timelines depend on your requirements and are discussed with you."
        steps={PAGE_PROCESS} />

      <CTABand title="Planning an Industrial Laboratory or Equipment Setup?"
        text="Tell us about your equipment requirements and our team will help with suitable products, supply and installation needs."
        primary={{ label: 'Request a Quote', to: '/#enquiry' }}
        secondary={{ label: 'WhatsApp Us' }} />
    </>
  );
}
