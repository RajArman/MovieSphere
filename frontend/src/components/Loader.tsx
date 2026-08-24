import './Loader.css'

interface LoaderProps {
  text?: string
}

function Loader({ text = 'Loading...' }: LoaderProps) {
  return (
    <div className="loader-container">
      <div className="loader-spinner" />
      {text && <p className="loader-text">{text}</p>}
    </div>
  )
}

export default Loader
