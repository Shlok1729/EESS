import { ButtonLink, Kicker } from '../components/site/ui';

const NotFound = () => (
  <section className="mx-auto flex min-h-[75vh] max-w-7xl flex-col justify-center px-5 pt-28 sm:px-8">
    <Kicker>Error 404</Kicker>
    <h1 className="mt-6 max-w-2xl font-display text-4xl font-extrabold tracking-tight text-navy sm:text-6xl">This page doesn't exist.</h1>
    <p className="mt-5 max-w-md text-lg text-mute">The link may be old or mistyped. Head back to the home page to continue.</p>
    <div className="mt-9">
      <ButtonLink to="/">Back to home</ButtonLink>
    </div>
  </section>
);

export default NotFound;
