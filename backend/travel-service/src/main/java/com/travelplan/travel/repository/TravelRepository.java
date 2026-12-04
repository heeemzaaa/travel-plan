package com.travelplan.travel.repository;

import com.travelplan.travel.model.Travel;
import org.springframework.data.neo4j.repository.Neo4jRepository;
import org.springframework.data.neo4j.repository.query.Query;

public interface TravelRepository extends Neo4jRepository<Travel, String> {

    @Query("MATCH (t:Travel {id: $id}) "
            + "OPTIONAL MATCH (t)-[:VISITS|INCLUDES_ACTIVITY|STAYS_AT|USES_TRANSPORT]->(child) "
            + "DETACH DELETE t, child")
    void detachDeleteCascade(String id);
}
