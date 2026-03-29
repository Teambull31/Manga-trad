import useProjectStore from './store/useProjectStore'
import ImportView from './components/ImportView'
import ProjectView from './components/ProjectView'

function App() {
  const view = useProjectStore((s) => s.view)

  return view === 'project' ? <ProjectView /> : <ImportView />
}

export default App
