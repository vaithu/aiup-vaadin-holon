# process.bpmn

The BPMN model `process.bpmn`, wrapped in Markdown so that every skill host installs it.
Use the content of the code block below; a copy written to disk takes the name `BP-XXX-<kebab-case-name>.bpmn`.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" id="Definitions_BP-XXX" targetNamespace="http://bpmn.io/schema/bpmn" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI">
  <bpmn:collaboration id="Collaboration_BP-XXX">
    <bpmn:participant id="Participant_Organization" name="Organization" processRef="BP-XXX" />
  </bpmn:collaboration>
  <bpmn:process id="BP-XXX" name="Process Name" isExecutable="false">
    <bpmn:documentation>Goal: One sentence on the business outcome the process delivers.
Trigger: The business event that starts the process.
Requirements: FR-XXX, FR-YYY
Status: Draft</bpmn:documentation>
    <bpmn:laneSet id="LaneSet_BP-XXX">
      <bpmn:lane id="Lane_Actor" name="Actor">
        <bpmn:flowNodeRef>StartEvent_Trigger</bpmn:flowNodeRef>
        <bpmn:flowNodeRef>Activity_UseCase</bpmn:flowNodeRef>
        <bpmn:flowNodeRef>EndEvent_Outcome</bpmn:flowNodeRef>
      </bpmn:lane>
    </bpmn:laneSet>
    <bpmn:startEvent id="StartEvent_Trigger" name="Trigger happened" />
    <bpmn:userTask id="Activity_UseCase" name="UC-XXX Use Case Name" />
    <bpmn:endEvent id="EndEvent_Outcome" name="Outcome reached" />
    <bpmn:sequenceFlow id="Flow_1" sourceRef="StartEvent_Trigger" targetRef="Activity_UseCase" />
    <bpmn:sequenceFlow id="Flow_2" sourceRef="Activity_UseCase" targetRef="EndEvent_Outcome" />
  </bpmn:process>
  <!--
    Diagram interchange (DI) below. Compute it by hand with the grid described
    in SKILL.md "Diagram layout" — never leave it out, or a modeler such as
    bpmn.io shows an empty canvas.
  -->
  <bpmndi:BPMNDiagram id="BPMNDiagram_1">
    <bpmndi:BPMNPlane id="BPMNPlane_1" bpmnElement="Collaboration_BP-XXX">
      <bpmndi:BPMNShape id="Participant_Organization_di" bpmnElement="Participant_Organization" isHorizontal="true">
        <dc:Bounds x="160" y="80" width="400" height="120" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Lane_Actor_di" bpmnElement="Lane_Actor" isHorizontal="true">
        <dc:Bounds x="190" y="80" width="370" height="120" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="StartEvent_Trigger_di" bpmnElement="StartEvent_Trigger">
        <dc:Bounds x="222" y="122" width="36" height="36" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Activity_UseCase_di" bpmnElement="Activity_UseCase">
        <dc:Bounds x="340" y="100" width="100" height="80" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="EndEvent_Outcome_di" bpmnElement="EndEvent_Outcome">
        <dc:Bounds x="502" y="122" width="36" height="36" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNEdge id="Flow_1_di" bpmnElement="Flow_1">
        <di:waypoint x="258" y="140" />
        <di:waypoint x="340" y="140" />
      </bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="Flow_2_di" bpmnElement="Flow_2">
        <di:waypoint x="440" y="140" />
        <di:waypoint x="502" y="140" />
      </bpmndi:BPMNEdge>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>
```
