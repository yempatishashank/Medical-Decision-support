import os
from dotenv import load_dotenv

load_dotenv()

from crewai import LLM
from crewai import Agent, Crew, Process, Task
from crewai.project import CrewBase, agent, crew, task
from crewai_tools import (
    FileReadTool,
    ExaSearchTool,
)


def _default_llm() -> LLM:
    """Pick the best available free LLM based on env vars."""
    gemini_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    groq_key = os.getenv("GROQ_API_KEY")
    openai_key = os.getenv("OPENAI_API_KEY")

    if gemini_key:
        return LLM(model="gemini/gemini-2.0-flash", api_key=gemini_key)
    elif groq_key:
        return LLM(model="groq/llama-3.3-70b-versatile", api_key=groq_key)
    elif openai_key:
        return LLM(model="openai/gpt-4o-mini", api_key=openai_key)
    else:
        # Fallback: crewAI will raise a helpful error when the agent runs
        return LLM(model="gemini/gemini-2.0-flash")


@CrewBase
class MedicalDecisionSupportAssistantCrew:
    """MedicalDecisionSupportAssistant crew"""

    @agent
    def senior_medical_history_analyst(self) -> Agent:
        return Agent(
            config=self.agents_config["senior_medical_history_analyst"],  # type: ignore[index]
            tools=[FileReadTool()],
            reasoning=False,
            max_reasoning_attempts=None,
            inject_date=True,
            allow_delegation=False,
            max_iter=25,
            max_rpm=None,
            max_execution_time=None,
            llm=_default_llm(),
        )

    @agent
    def clinical_symptom_specialist(self) -> Agent:
        return Agent(
            config=self.agents_config["clinical_symptom_specialist"],  # type: ignore[index]
            tools=[ExaSearchTool()],
            reasoning=False,
            max_reasoning_attempts=None,
            inject_date=True,
            allow_delegation=False,
            max_iter=25,
            max_rpm=None,
            max_execution_time=None,
            llm=_default_llm(),
        )

    @agent
    def medical_literature_and_guidelines_specialist(self) -> Agent:
        return Agent(
            config=self.agents_config["medical_literature_and_guidelines_specialist"],  # type: ignore[index]
            tools=[ExaSearchTool()],
            reasoning=False,
            max_reasoning_attempts=None,
            inject_date=True,
            allow_delegation=False,
            max_iter=25,
            max_rpm=None,
            max_execution_time=None,
            llm=_default_llm(),
        )

    @agent
    def clinical_pharmacologist_and_drug_safety_specialist(self) -> Agent:
        return Agent(
            config=self.agents_config["clinical_pharmacologist_and_drug_safety_specialist"],  # type: ignore[index]
            tools=[ExaSearchTool()],
            reasoning=False,
            max_reasoning_attempts=None,
            inject_date=True,
            allow_delegation=False,
            max_iter=25,
            max_rpm=None,
            max_execution_time=None,
            llm=_default_llm(),
        )

    @agent
    def clinical_risk_stratification_expert(self) -> Agent:
        return Agent(
            config=self.agents_config["clinical_risk_stratification_expert"],  # type: ignore[index]
            tools=[ExaSearchTool()],
            reasoning=False,
            max_reasoning_attempts=None,
            inject_date=True,
            allow_delegation=False,
            max_iter=25,
            max_rpm=None,
            max_execution_time=None,
            llm=_default_llm(),
        )

    @agent
    def senior_clinical_documentation_specialist(self) -> Agent:
        return Agent(
            config=self.agents_config["senior_clinical_documentation_specialist"],  # type: ignore[index]
            tools=[FileReadTool()],
            reasoning=False,
            max_reasoning_attempts=None,
            inject_date=True,
            allow_delegation=False,
            max_iter=25,
            max_rpm=None,
            max_execution_time=None,
            llm=_default_llm(),
        )

    @task
    def analyze_patient_profile(self) -> Task:
        return Task(
            config=self.tasks_config["analyze_patient_profile"],  # type: ignore[index]
            markdown=False,
        )

    @task
    def interpret_symptoms_and_generate_differential_diagnosis(self) -> Task:
        return Task(
            config=self.tasks_config["interpret_symptoms_and_generate_differential_diagnosis"],  # type: ignore[index]
            markdown=False,
        )

    @task
    def retrieve_relevant_medical_guidelines_and_protocols(self) -> Task:
        return Task(
            config=self.tasks_config["retrieve_relevant_medical_guidelines_and_protocols"],  # type: ignore[index]
            markdown=False,
        )

    @task
    def assess_drug_interactions_and_allergy_risks(self) -> Task:
        return Task(
            config=self.tasks_config["assess_drug_interactions_and_allergy_risks"],  # type: ignore[index]
            markdown=False,
        )

    @task
    def assess_patient_risk_level(self) -> Task:
        return Task(
            config=self.tasks_config["assess_patient_risk_level"],  # type: ignore[index]
            markdown=False,
        )

    @task
    def generate_clinical_decision_support_report(self) -> Task:
        return Task(
            config=self.tasks_config["generate_clinical_decision_support_report"],  # type: ignore[index]
            markdown=False,
        )

    @crew
    def crew(self) -> Crew:
        """Creates the MedicalDecisionSupportAssistant crew"""
        return Crew(
            agents=self.agents,  # type: ignore
            tasks=self.tasks,    # type: ignore
            process=Process.sequential,
            verbose=True,
            chat_llm=_default_llm(),
        )
