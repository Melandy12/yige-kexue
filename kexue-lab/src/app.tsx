import { Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import HomePage from '@/pages/HomePage/HomePage';
import LessonPage from '@/pages/LessonPage/LessonPage';
import WallPage from '@/pages/WallPage/WallPage';
import TeacherPage from '@/pages/TeacherPage/TeacherPage';
import ChapterPage from '@/pages/ChapterPage/ChapterPage';
import LessonView from '@/pages/LessonView/LessonView';
import NotFoundPage from '@/pages/NotFoundPage/NotFoundPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="lesson" element={<LessonPage />} />
        <Route path="light" element={<ChapterPage groupId="light" />} />
        <Route path="light/:no" element={<LessonView groupId="light" />} />
        <Route path="sound" element={<ChapterPage groupId="sound" />} />
        <Route path="sound/:no" element={<LessonView groupId="sound" />} />
        <Route path="wall" element={<WallPage />} />
        <Route path="teacher" element={<TeacherPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
