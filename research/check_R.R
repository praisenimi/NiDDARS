# Run: Rscript research/check_R.R research/example
args <- commandArgs(trailingOnly=TRUE)
stopifnot(length(args)==1L)
load <- function(n) read.csv(file.path(args[1], paste0(n, ".csv")), colClasses="character", na.strings="", check.names=FALSE)
a <- load("assessments"); b <- load("responses"); c <- load("components"); l <- load("latest_assessments")
key <- function(x) paste(x$assessment_id,x$revision,sep=":")
stopifnot(!anyDuplicated(key(a)), !anyDuplicated(paste(key(b),b$item_id)), !anyDuplicated(paste(key(c),c$component_id)))
stopifnot(all(key(b) %in% key(a)), all(paste(key(c),c$source_item_id) %in% paste(key(b),b$item_id)))
for(k in key(a)) {
 x <- a[key(a)==k,]; cc <- c[key(c)==k,]; bb <- b[key(b)==k,]
 stopifnot(nrow(cc)==11L,nrow(bb)==(if(x$mode=="integrated") 25L else 11L),
           sum(as.integer(cc$points))==as.integer(x$nidrs_total))
}
stopifnot(setequal(key(l),key(a[a$is_latest=="1",])), !anyDuplicated(l$assessment_id))
stopifnot(all(as.integer(l$revision)==vapply(l$assessment_id,function(i) as.integer(max(as.integer(a$revision[a$assessment_id==i]))),integer(1))))
cat("PASS structural and score-sum checks; latest records:",nrow(l),"total:",sum(as.integer(l$nidrs_total)),"\n")
