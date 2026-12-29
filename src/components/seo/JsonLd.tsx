const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://uims.usas.edu.my'

export default function JsonLd() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'UIMS - USAS Internship Management System',
    alternateName: 'USAS Internship Portal',
    url: SITE_URL,
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Web',
    description:
      'Official industrial training and internship placement portal for Universiti Sultan Azlan Shah students, academic supervisors, and coordinators.',
    provider: {
      '@type': 'CollegeOrUniversity',
      name: 'Universiti Sultan Azlan Shah',
      url: 'https://www.usas.edu.my',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Bukit Chandan',
        postalCode: '33000',
        addressLocality: 'Kuala Kangsar',
        addressRegion: 'Perak Darul Ridzuan',
        addressCountry: 'MY',
      },
    },
  }

  return (
    <script
      type="application/ld+json"
      // Escape "<" to prevent closing the script tag
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
    />
  )
}
