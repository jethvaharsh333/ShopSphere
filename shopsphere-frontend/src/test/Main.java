class Solution {
    public List<Integer> eventualSafeNodes(int[][] graph) {
        int n = graph.length;

        List<List<Integer>> reverseGraph = new ArrayList<>();
        int[] inDegree = new int[n];
        for(int i=0 ; i<n ; i++) reverseGraph.add(new ArrayList<>());
        for(int node=0 ; node<n ; node++){
            for(int neigh: graph[node]){
                inDegree[node]++;
                reverseGraph.get(neigh).add(node);
            }
        }

        List<Integer> safeNodes = ArrayList<>();

        Queue<Integer> queue = new LinkedList<>();
        for(int node=0 ; node<n ; node++){
            if(inDegree[node] == 0){
                safeNodes.add(node);
                queue.add(node);
            } 
        }

        while(!queue.isEmpty()){
            int node = queue.poll();

            for(int neigh: reverseGraph.get(node)){
                if(--inDegree[neigh] == 0){
                    safeNodes.add(node);
                    queue.add(node);
                } 
            }
        }

        Collections.sort(safeNodes);
        
        return safeNodes;
    }
}