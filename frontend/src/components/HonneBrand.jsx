// Use the same pixel-aligned mark in the app and the browser tab.
export default function HonneBrand({ size = 30 }) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}favicon.svg?v=2`}
      width={size}
      height={size}
      alt=""
      style={{ flex: 'none' }}
    />
  );
}
