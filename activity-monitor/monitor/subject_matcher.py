
import re
from collections import Counter


MINIMUM_SCORE = 2
MINIMUM_MARGIN = 1

STOP_WORDS = {
    "the", "and", "for", "with", "from", "into",
    "using", "about", "part", "chapter", "tutorial",
    "notes", "lecture", "video", "course", "lesson",
    "introduction", "complete", "basic", "advanced",
    "learn", "learning", "study", "studying",
}

SUBJECT_KEYWORDS = {
    "Data Structures & Algorithms": {
        "array", "arrays", "linked list", "linked lists",
        "stack", "stacks", "queue", "queues",
        "tree", "trees", "binary tree", "bst",
        "graph", "graphs", "dijkstra", "recursion",
        "dynamic programming", "dp", "sorting",
        "searching", "leetcode", "backtracking",
        "sliding window", "two pointer", "hashmap",
    },
    "Database Management Systems": {
        "dbms", "database", "databases", "sql",
        "normalization", "transaction", "transactions",
        "indexing", "index", "joins", "join",
        "relational algebra", "primary key",
        "foreign key", "acid properties",
        "query optimization", "postgresql",
    },
    "Operating Systems": {
        "operating system", "process", "processes",
        "thread", "threads", "scheduling",
        "deadlock", "deadlocks", "semaphore",
        "semaphores", "mutex", "paging",
        "segmentation", "virtual memory",
        "memory management", "cpu scheduling",
        "synchronization",
    },
    "Computer Networks": {
        "computer networks", "networking",
        "osi model", "tcp", "tcp ip", "udp",
        "http", "https", "dns", "routing",
        "switching", "subnetting", "ip address",
        "network protocol", "network protocols",
        "firewall", "ethernet",
    },
    "Deep Learning": {
        "deep learning", "neural network",
        "neural networks", "cnn", "rnn",
        "lstm", "backpropagation", "backprop",
        "convolutional", "convolution",
        "transformer", "transformers",
        "activation function", "gradient descent",
        "epochs", "pytorch", "tensorflow",
    },
    "Java Programming": {
        "java", "core java", "java programming",
        "jvm", "jre", "jdk", "collections",
        "inheritance", "polymorphism",
        "encapsulation", "abstraction",
        "multithreading", "exception handling",
        "interfaces", "generics",
    },
    "Machine Learning": {
        "machine learning", "supervised learning",
        "unsupervised learning", "regression",
        "classification", "clustering",
        "decision tree", "random forest",
        "k means", "knn", "svm",
        "feature engineering", "overfitting",
        "underfitting", "model evaluation",
    },
}


def normalize_text(value):
    if not value:
        return ""

    value = value.lower()
    value = re.sub(r"[^a-z0-9+#.\s]", " ", value)
    value = re.sub(r"\s+", " ", value)

    return value.strip()


def tokenize(value):
    normalized = normalize_text(value)

    return {
        word
        for word in normalized.split()
        if word not in STOP_WORDS and len(word) > 1
    }


def phrase_matches(text, phrase):
    normalized_text = f" {normalize_text(text)} "
    normalized_phrase = f" {normalize_text(phrase)} "

    return normalized_phrase in normalized_text


def calculate_subject_score(window_title, subject):
    subject_name = subject.get("name", "")
    description = subject.get("description", "")

    title = normalize_text(window_title)

    if not title:
        return 0

    score = 0

    if subject_name and phrase_matches(title, subject_name):
        score += 5

    subject_keywords = SUBJECT_KEYWORDS.get(
        subject_name,
        set(),
    )

    for keyword in subject_keywords:
        if phrase_matches(title, keyword):
            score += 3

    description_tokens = tokenize(description)
    title_tokens = tokenize(title)

    matching_tokens = title_tokens.intersection(
        description_tokens
    )

    score += len(matching_tokens)

    return score


def suggest_subject(window_title, subjects):
    if not window_title or not subjects:
        return None

    scores = []

    for subject in subjects:
        score = calculate_subject_score(
            window_title,
            subject,
        )

        if score >= MINIMUM_SCORE:
            scores.append({
                "subject_id": subject.get("id"),
                "subject_name": subject.get("name"),
                "score": score,
            })

    if not scores:
        return None

    scores.sort(
        key=lambda item: item["score"],
        reverse=True,
    )

    best = scores[0]

    if len(scores) > 1:
        second_best = scores[1]

        if best["score"] - second_best["score"] < MINIMUM_MARGIN:
            return None

    return {
        "subject_id": best["subject_id"],
        "subject_name": best["subject_name"],
        "confidence_score": best["score"],
    }
