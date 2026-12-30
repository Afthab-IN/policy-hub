import { Link } from 'react-router-dom';
import { useTitle } from '../components/ui';

export function NotFound({
  title = 'This page is not in the register',
  body,
}: {
  title?: string;
  body?: string;
}) {
  useTitle('Not found');
  return (
    <div className="page narrow">
      <p className="kicker">Not found</p>
      <h1>{title}</h1>
      <p className="lede">
        {body ?? 'The address may be mistyped, or the record may have been removed when the demo was reset.'}
      </p>
      <p>
        <Link to="/">Back to the register</Link> · <Link to="/policies">Open the library</Link>
      </p>
    </div>
  );
}
