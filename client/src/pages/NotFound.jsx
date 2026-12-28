import { Link } from 'react-router-dom';

function NotFound() {
  return (
    <main className="page-shell not-found-page">
      <section className="not-found-card">
        <div className="not-found-code">404</div>
        <span className="page-eyebrow">PAGE NOT FOUND</span>
        <h2>This page isn't available</h2>
        <p>
          The address may be incorrect, or the page may have been moved.
          Return to the overview to continue monitoring your API.
        </p>
        <div className="not-found-actions">
          <Link to="/" className="primary-link-button">Back to Overview</Link>
          <Link to="/testing" className="secondary-link-button">Open API Testing</Link>
        </div>
      </section>
    </main>
  );
}

export default NotFound;
