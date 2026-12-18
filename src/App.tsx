import { Routes, Route, useLocation } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Quiz from "./pages/Quiz";
import QuestionBank from "./pages/QuestionBank";
import NotFound from "./pages/NotFound";

export default function App() {
  const location = useLocation();
  const pageKey = `${location.pathname}${location.search}`;

  return (
    <Layout>
      <div key={pageKey} className="page-enter">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/quiz" element={<Quiz />} />
          <Route path="/questions" element={<QuestionBank />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
    </Layout>
  );
}
