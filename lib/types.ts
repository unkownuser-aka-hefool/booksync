export type BookFormat = 'pdf' | 'epub' | 'mobi'

export interface Book {
  id: string
  user_id: string
  title: string
  file_name: string
  format: BookFormat
  file_size: number | null
  storage_path: string
  created_at: string
  updated_at: string
}

export interface ReadingProgress {
  user_id: string
  book_id: string
  location: string | null
  percent: number | null
  updated_at: string
}
