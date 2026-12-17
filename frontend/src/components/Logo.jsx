import { useContext, useEffect, useState } from 'react';
import { TenantContext } from '../context/TenantContext.jsx';

function Logo({ showName = true, name, logoUrl }) {
  const tenantContext = useContext(TenantContext);
  const tenant = tenantContext?.tenant;

  const resolvedName = name ?? tenant?.name ?? 'TenantOS';
  const resolvedLogoUrl = logoUrl !== undefined ? logoUrl : tenant?.logoUrl || '';
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [resolvedLogoUrl]);

  const showImageLogo = Boolean(resolvedLogoUrl) && !imgError;

  return (
    <div className="brand-logo">
      {showImageLogo ? (
        <img
          src={resolvedLogoUrl}
          alt={`${resolvedName} logo`}
          className="brand-logo-img"
          onError={() => setImgError(true)}
        />
      ) : (
        <div className="brand-logo-icon" aria-hidden="true">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect
              x="3"
              y="3"
              width="8"
              height="8"
              rx="2"
              fill="currentColor"
            />
            <rect
              x="13"
              y="3"
              width="8"
              height="8"
              rx="2"
              fill="currentColor"
              fillOpacity="0.65"
            />
            <rect
              x="3"
              y="13"
              width="8"
              height="8"
              rx="2"
              fill="currentColor"
              fillOpacity="0.65"
            />
            <rect
              x="13"
              y="13"
              width="8"
              height="8"
              rx="2"
              fill="currentColor"
              fillOpacity="0.3"
            />
          </svg>
        </div>
      )}

      {showName && <span className="brand-logo-text">{resolvedName}</span>}
    </div>
  );
}

export default Logo;
