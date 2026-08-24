import { useState, type FormEvent } from 'react'
import './SearchBar.css'

interface SearchBarProps {
  onSearch?: (query: string) => void
  placeholder?: string
}

function SearchBar({ onSearch, placeholder = 'Search movies...' }: SearchBarProps) {
  const [query, setQuery] = useState('')

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (onSearch) {
      onSearch(query.trim())
    }
  }

  return (
    <form className="search-bar" onSubmit={handleSubmit}>
      <div className="search-bar-input-wrapper">
        <span className="search-bar-icon">🔍</span>
        <input
          type="text"
          className="search-bar-input"
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <button type="submit" className="search-bar-btn">Search</button>
    </form>
  )
}

export default SearchBar
