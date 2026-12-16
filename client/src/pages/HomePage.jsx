import useMeta from '../hooks/useMeta.js';
import HeroSection from '../components/HeroSection.jsx';
import Marquee from '../components/Marquee.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import EnquiryForm from '../components/EnquiryForm.jsx';
import Icon from '../components/Icon.jsx';
import { SITE, whatsappLink } from '../config/site.js';

export default function HomePage() {
  useMeta({
    title: 'Industrial Solutions | Engineering Equipment & Laboratory Systems',
    description: 'Explore industrial training equipment, hydraulic and pneumatic systems, electrical machines, laboratory equipment, installation, and commissioning services.',
  });

  return (
    <>
      <HeroSection />
      <Marquee />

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
