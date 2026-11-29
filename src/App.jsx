import{ BrowserRouter, Route, Routes } from "react-router-dom";
import Home from "@/pages/Home";

function NotFound() {
    return(
        <main className="flex min-h-screen items-center justify-center p-4">
            <div className= "panel panel-gold studs animate-pop p-8 text-center">
                <h1 className= "title-pixel text-[1rem] text-gold"> Página no encontrada </h1>
                <a className= "pbtn mt-6" href="/">
                 ▶ Volver al juego
                </a>
                </div>
                </main>

    );
    
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
