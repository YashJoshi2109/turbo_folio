import { ReactNode } from 'react';
import { Metadata } from 'next';
import { Archivo, Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const display = Archivo({ subsets: ['latin'], weight: ['800', '900'], variable: '--font-display' });
const sans = Inter({ subsets: ['latin'], variable: '--font-sans' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

const title = 'Yash Joshi | Data Scientist & ML Engineer';
const description =
  'Data Scientist and ML Engineer with 6+ years shipping production ML for banks, quantitative research and retail wireless: GenAI agents, causal forecasting and MLOps on Snowflake, Databricks and AWS.';

export const metadata: Metadata = {
  title,
  description,
  keywords:
    'Yash Joshi, Data Scientist, ML Engineer, GenAI, LLM, Snowflake Cortex, Databricks, MLOps, Causal Inference, Dallas Texas',
  metadataBase: new URL('https://port-folio-amber-phi.vercel.app'),
  icons: { icon: [{ url: '/favicon.png', type: 'image/png' }], apple: '/favicon.png' },
  openGraph: { title, description, url: 'https://port-folio-amber-phi.vercel.app', siteName: 'Yash Joshi', locale: 'en_US', type: 'website' },
  twitter: { card: 'summary_large_image', title, description },
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
