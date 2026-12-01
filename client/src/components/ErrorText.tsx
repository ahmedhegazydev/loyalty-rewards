import { errorMessage } from '../store/api';

export default function ErrorText({ error }: { error: unknown }) {
  const message = errorMessage(error);
  return message ? (
    <p className="error" role="alert" data-cy="error">
      {message}
    </p>
  ) : null;
}
